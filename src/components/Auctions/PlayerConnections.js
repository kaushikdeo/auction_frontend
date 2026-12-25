import React, { useEffect, useMemo, useState } from "react";
import { DeleteOutlined, ReloadOutlined } from "@ant-design/icons";
import { Select, message, Button, Table, Tag, Input, Space } from "antd";
import Dropzone from "react-dropzone";
import { useMutation, useQuery } from "@apollo/client";
import { toast } from "react-toastify";
import { useAuthContext } from "../../hooks/useAuthContext";
import { REMOVE_CONNECTION } from "../../graphql/mutations/userMutations";
import { GET_LOGGED_IN_USER } from "../../graphql/queries/userQueries";
import AddConnections from "../User/AddConnections";
import AuctioneerLayout from "../Dashbaord/AuctioneerLayout";
import LoadingPage from "../UtilityComponents/LoadingPage";
import { uploadConnectionsExcel } from "../../utils/uploadConnectionsExcel";
import "./playerConnections.scss";

const normalizeBuckets = (connectionBucket) => {
  if (!connectionBucket) return [];
  return Array.isArray(connectionBucket) ? connectionBucket : [connectionBucket];
};

const PlayerConnections = () => {
  const [currentSelection, setCurrentSelection] = useState("ALL");
  const [importBucket, setImportBucket] = useState("PoolA");
  const [excelUploading, setExcelUploading] = useState(false);
  const { authLoading } = useAuthContext();
  const { data, loading, error, refetch } = useQuery(GET_LOGGED_IN_USER, {
    fetchPolicy: "cache-and-network",
  });
  const [removeConnection, { loading: removing }] = useMutation(REMOVE_CONNECTION, {
    refetchQueries: [{ query: GET_LOGGED_IN_USER }],
    awaitRefetchQueries: true,
  });

  const connections = data?.getMe?.connections ?? [];

  const bucketOptions = useMemo(() => {
    const names = new Set();
    connections.forEach((entry) => {
      normalizeBuckets(entry?.connectionBucket).forEach((b) => b && names.add(b));
    });
    const options = [...names].sort().map((bucketName) => ({
      value: bucketName,
      label: bucketName,
    }));
    options.unshift({ value: "ALL", label: "ALL" });
    return options;
  }, [connections]);

  useEffect(() => {
    if (!importBucket && bucketOptions.length > 1) {
      const first = bucketOptions.find((o) => o.value !== "ALL");
      if (first) setImportBucket(first.value);
    }
  }, [bucketOptions, importBucket]);

  const filteredRows = useMemo(() => {
    return connections.filter((entry) => {
      if (currentSelection === "ALL" || !currentSelection) return true;
      return normalizeBuckets(entry?.connectionBucket).includes(currentSelection);
    });
  }, [connections, currentSelection]);

  const handleRemoveConnection = async (connectionUserId) => {
    if (!connectionUserId) return;
    try {
      const result = await removeConnection({ variables: { connectionUserId } });
      if (result.data?.removeConnection) {
        message.success("Connection removed.");
      } else {
        message.error("Could not remove connection.");
      }
    } catch {
      message.error("Could not remove connection.");
    }
  };

  const handleMasterUpload = async (file) => {
    if (!file || !data?.getMe?.userId) return;
    const bucketName = (importBucket || "").trim() || "PoolA";
    setExcelUploading(true);
    try {
      await uploadConnectionsExcel(file, {
        auctioneerUserId: data.getMe.userId,
        bucketName,
      });
      await refetch();
      toast.success("Connections updated from spreadsheet.");
    } catch (err) {
      toast.error(err?.message || "Connections upload failed.");
    } finally {
      setExcelUploading(false);
    }
  };

  if (authLoading || (loading && !data)) {
    return <LoadingPage />;
  }

  if (error) {
    return (
      <AuctioneerLayout activeNav="connections" title="Your Connections" subtitle="Manage players and buckets">
        <h2 className="connections-error">Could not load connections. Try again.</h2>
        <Button type="primary" onClick={() => refetch()}>
          Retry
        </Button>
      </AuctioneerLayout>
    );
  }

  const columns = [
    {
      title: "",
      key: "avatar",
      width: 56,
      render: (_, row) => {
        const u = row.user;
        if (u?.imageUrl) {
          return <img src={u.imageUrl} className="connections-avatar" alt="" />;
        }
        const initials = `${u?.firstName?.[0] || ""}${u?.lastName?.[0] || ""}`.toUpperCase();
        return <div className="connections-avatar-fallback">{initials || "?"}</div>;
      },
    },
    {
      title: "Name",
      key: "name",
      render: (_, row) => (
        <span className="connections-name">
          {row.user?.firstName} {row.user?.lastName}
        </span>
      ),
    },
    {
      title: "Email",
      dataIndex: ["user", "email"],
      key: "email",
    },
    {
      title: "Role",
      key: "role",
      render: (_, row) =>
        (row.user?.role || []).map((r) => (
          <Tag key={r} color="blue">
            {r}
          </Tag>
        )),
    },
    {
      title: "Buckets",
      key: "buckets",
      render: (_, row) =>
        normalizeBuckets(row.connectionBucket).map((b) => (
          <Tag key={b}>{b}</Tag>
        )),
    },
    {
      title: "Actions",
      key: "actions",
      width: 80,
      render: (_, row) => (
        <Button
          type="text"
          danger
          icon={<DeleteOutlined />}
          loading={removing}
          aria-label={`Remove ${row.user?.email}`}
          onClick={() => handleRemoveConnection(row.user?.userId)}
        />
      ),
    },
  ];

  return (
    <AuctioneerLayout
      activeNav="connections"
      title="Your Connections"
      subtitle="Search, import, and organize players by bucket"
    >
      <div className="connections-page">
        <section className="connections-panel">
          <h3 className="connections-section-title">Add by email</h3>
          <AddConnections onAdded={() => refetch()} />
        </section>

        <section className="connections-panel">
          <h3 className="connections-section-title">Import from Excel (Master sheet)</h3>
          <Space wrap className="connections-import-meta">
            <span>Target bucket</span>
            <Input
              value={importBucket}
              onChange={(e) => setImportBucket(e.target.value)}
              placeholder="PoolA"
              style={{ width: 160 }}
            />
            <Button icon={<ReloadOutlined />} onClick={() => refetch()}>
              Refresh list
            </Button>
          </Space>
          <Dropzone
            accept={{
              "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
            }}
            multiple={false}
            disabled={excelUploading}
            onDrop={(files) => handleMasterUpload(files[0])}
          >
            {({ getRootProps, getInputProps, isDragActive }) => (
              <div
                className={`connections-dropzone${isDragActive ? " connections-dropzone--active" : ""}`}
                {...getRootProps()}
              >
                <input {...getInputProps()} />
                <p>{excelUploading ? "Uploading…" : "Drop .xlsx here or click to upload"}</p>
              </div>
            )}
          </Dropzone>
        </section>

        <section className="connections-panel connections-table-panel">
          <div className="connections-table-toolbar">
            <h3 className="connections-section-title">{`All connections (${filteredRows.length})`}</h3>
            <Select
              value={currentSelection}
              style={{ width: 180 }}
              onChange={setCurrentSelection}
              options={bucketOptions}
              placeholder="Filter by bucket"
            />
          </div>
          {filteredRows.length === 0 ? (
            <p className="connections-empty">
              No connections yet. Search by email above or import a Master spreadsheet.
            </p>
          ) : (
            <Table
              rowKey={(row) => row.user?.userId}
              columns={columns}
              dataSource={filteredRows}
              pagination={{ pageSize: 10, showSizeChanger: true }}
              className="connections-table"
            />
          )}
        </section>
      </div>
    </AuctioneerLayout>
  );
};

export default PlayerConnections;