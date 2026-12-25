import React, { useEffect, useMemo, useState } from "react";
import {
  DeleteOutlined,
  ReloadOutlined,
  PlusOutlined,
  DownloadOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import { saveAs } from "file-saver";
import { Select, message, Button, Table, Tag, Input, Space, Modal, Alert } from "antd";
import Dropzone from "react-dropzone";
import { useMutation, useQuery } from "@apollo/client";
import { toast } from "react-toastify";
import { useAuthContext } from "../../hooks/useAuthContext";
import {
  REMOVE_CONNECTION,
  UPDATE_CONNECTION_BUCKET_TAGS,
  ADD_CONNECTION_BUCKET_NAME,
} from "../../graphql/mutations/userMutations";
import { GET_LOGGED_IN_USER } from "../../graphql/queries/userQueries";
import AddConnections from "../User/AddConnections";
import AddIndividualToBucket from "../User/AddIndividualToBucket";
import AuctioneerLayout from "../Dashbaord/AuctioneerLayout";
import LoadingPage from "../UtilityComponents/LoadingPage";
import { uploadConnectionsExcel } from "../../utils/uploadConnectionsExcel";
import { downloadConnectionsMasterTemplate } from "../../utils/downloadConnectionsMasterTemplate";
import "./playerConnections.scss";

const normalizeBuckets = (connectionBucket) => {
  if (!connectionBucket) return [];
  return Array.isArray(connectionBucket) ? connectionBucket : [connectionBucket];
};

const buildInvalidImportRows = (summary) => {
  if (summary?.invalidRowSummaries?.length) {
    return summary.invalidRowSummaries.map((row, i) => ({
      key: `${row.email}-${row.row}-${i}`,
      row: row.row,
      email: row.email || "—",
      reasons: (row.reasons || []).join("; "),
    }));
  }
  const entries = summary?.validationResult?.invalidEntries ?? [];
  return entries.map((entry, i) => ({
    key: `invalid-${entry.index}-${i}`,
    row: entry.index + 1,
    email: entry.object?.email || "—",
    reasons: (entry.errors || [])
      .map((err) => {
        const path = Array.isArray(err.path) ? err.path.join(".") : err.path;
        return `${path || "field"}: ${err.message}`;
      })
      .join("; "),
  }));
};

const PlayerConnections = () => {
  const [currentSelection, setCurrentSelection] = useState("ALL");
  const [importBucket, setImportBucket] = useState("PoolA");
  const [newBucketName, setNewBucketName] = useState("");
  const [excelUploading, setExcelUploading] = useState(false);
  const [importSummary, setImportSummary] = useState(null);
  const [poolSearch, setPoolSearch] = useState("");
  const { authLoading } = useAuthContext();
  const { data, loading, error, refetch } = useQuery(GET_LOGGED_IN_USER, {
    fetchPolicy: "cache-and-network",
  });
  const [removeConnection, { loading: removing }] = useMutation(REMOVE_CONNECTION, {
    refetchQueries: [{ query: GET_LOGGED_IN_USER }],
    awaitRefetchQueries: true,
  });
  const [updateBucketTags] = useMutation(UPDATE_CONNECTION_BUCKET_TAGS, {
    refetchQueries: [{ query: GET_LOGGED_IN_USER }],
  });
  const [addBucketName] = useMutation(ADD_CONNECTION_BUCKET_NAME, {
    refetchQueries: [{ query: GET_LOGGED_IN_USER }],
  });

  const connections = data?.getMe?.connections ?? [];
  const poolSize = connections.length;

  const bucketOptions = useMemo(() => {
    const names = new Set(data?.getMe?.connectionBuckets || []);
    connections.forEach((entry) => {
      normalizeBuckets(entry?.connectionBucket).forEach((b) => b && names.add(b));
    });
    const options = [...names].sort().map((bucketName) => ({
      value: bucketName,
      label: bucketName,
    }));
    options.unshift({ value: "ALL", label: "ALL" });
    return options;
  }, [connections, data?.getMe?.connectionBuckets]);

  const bucketTagOptions = useMemo(
    () => bucketOptions.filter((o) => o.value !== "ALL"),
    [bucketOptions]
  );

  const connectionUserIds = useMemo(
    () => new Set(connections.map((c) => c?.user?.userId).filter(Boolean)),
    [connections]
  );

  useEffect(() => {
    if (!importBucket && bucketOptions.length > 1) {
      const first = bucketOptions.find((o) => o.value !== "ALL");
      if (first) setImportBucket(first.value);
    }
  }, [bucketOptions, importBucket]);

  const bucketFilteredRows = useMemo(() => {
    return connections.filter((entry) => {
      if (currentSelection === "ALL" || !currentSelection) return true;
      return normalizeBuckets(entry?.connectionBucket).includes(currentSelection);
    });
  }, [connections, currentSelection]);

  const filteredRows = useMemo(() => {
    const q = poolSearch.trim().toLowerCase();
    if (!q) return bucketFilteredRows;
    return bucketFilteredRows.filter((entry) => {
      const u = entry.user;
      const name = `${u?.firstName || ""} ${u?.lastName || ""}`.trim().toLowerCase();
      const email = (u?.email || "").toLowerCase();
      return name.includes(q) || email.includes(q);
    });
  }, [bucketFilteredRows, poolSearch]);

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

  const handleBucketTagsChange = async (connectionUserId, tags) => {
    try {
      const result = await updateBucketTags({
        variables: { connectionUserId, connectionBucket: tags },
      });
      if (result.data?.updateConnectionBucketTags) {
        message.success("Buckets updated.");
      } else {
        message.error("Could not update buckets.");
      }
    } catch {
      message.error("Could not update buckets.");
    }
  };

  const handleAddBucketName = async () => {
    const name = newBucketName.trim();
    if (!name) return;
    try {
      const result = await addBucketName({ variables: { bucketName: name } });
      if (result.data?.addConnectionBucketName) {
        setNewBucketName("");
        setImportBucket(name);
        message.success(`Bucket "${name}" added.`);
      } else {
        message.error(
          name.toUpperCase() === "ALL"
            ? '"ALL" is reserved for the pool filter.'
            : "Could not add bucket name."
        );
      }
    } catch {
      message.error("Could not add bucket name.");
    }
  };

  const handleDownloadMasterTemplate = async () => {
    try {
      const buffer = await downloadConnectionsMasterTemplate();
      saveAs(
        new Blob([buffer], {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        }),
        "connections-master-template.xlsx"
      );
    } catch {
      toast.error("Failed to download the connections template.");
    }
  };

  const handleMasterUpload = async (file) => {
    if (!file || !data?.getMe?.userId) return;
    const bucketName = (importBucket || "").trim() || "PoolA";
    setExcelUploading(true);
    try {
      const summary = await uploadConnectionsExcel(file, {
        auctioneerUserId: data.getMe.userId,
        bucketName,
      });
      await refetch();
      setImportSummary(summary);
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
      <AuctioneerLayout
        activeNav="connections"
        title="Your Connections"
        subtitle="Prepare roster for auctions — one pool, many buckets"
      >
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
      width: 260,
      render: (_, row) => (
        <Select
          mode="tags"
          style={{ width: "100%" }}
          value={normalizeBuckets(row.connectionBucket)}
          options={bucketTagOptions}
          placeholder="Buckets"
          onChange={(tags) => handleBucketTagsChange(row.user?.userId, tags)}
        />
      ),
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

  const filterLabel = (() => {
    const bucketPart =
      currentSelection === "ALL" || !currentSelection
        ? `bucket: all`
        : `bucket: ${currentSelection}`;
    const searchPart = poolSearch.trim()
      ? ` · search: "${poolSearch.trim()}"`
      : "";
    return `Showing ${filteredRows.length} of ${poolSize} (${bucketPart}${searchPart})`;
  })();

  return (
    <AuctioneerLayout
      activeNav="connections"
      title="Your Connections"
      subtitle="Prepare roster for auctions — one pool, many buckets"
    >
      <div className="connections-page">
        <section className="connections-panel">
          <h3 className="connections-section-title">Add by email</h3>
          <AddConnections
            onAdded={() => refetch()}
            defaultConnectionBucket={importBucket}
          />
        </section>

        <section className="connections-panel">
          <h3 className="connections-section-title">Add individual to bucket</h3>
          <p className="connections-bucket-hint">
            Find an existing user by email and tag them for a bucket (merges if they are already in
            your pool).
          </p>
          <AddIndividualToBucket
            bucketOptions={bucketTagOptions}
            defaultBucket={importBucket}
            connectionUserIds={connectionUserIds}
            onAdded={() => refetch()}
          />
        </section>

        <section className="connections-panel">
          <h3 className="connections-section-title">Buckets</h3>
          <Space wrap style={{ marginBottom: 12 }}>
            <Input
              value={newBucketName}
              onChange={(e) => setNewBucketName(e.target.value)}
              onPressEnter={handleAddBucketName}
              placeholder="New bucket name"
              style={{ width: 180 }}
            />
            <Button icon={<PlusOutlined />} onClick={handleAddBucketName}>
              Add bucket
            </Button>
          </Space>
          {bucketTagOptions.length > 0 ? (
            <Space wrap size={[8, 8]} className="connections-bucket-chips">
              {bucketTagOptions.map((o) => (
                <Tag
                  key={o.value}
                  color={importBucket === o.value ? "gold" : "default"}
                  style={{ cursor: "pointer" }}
                  onClick={() => {
                    setImportBucket(o.value);
                    setCurrentSelection(o.value);
                  }}
                >
                  {o.label}
                </Tag>
              ))}
            </Space>
          ) : (
            <p className="connections-bucket-hint">
              No named buckets yet. Add one above or assign buckets when importing connections.
            </p>
          )}
        </section>

        <section className="connections-panel">
          <div className="connections-import-header">
            <h3 className="connections-section-title">Import from Excel (Master sheet)</h3>
            <Button
              type="link"
              icon={<DownloadOutlined />}
              className="connections-template-link"
              onClick={handleDownloadMasterTemplate}
            >
              Download template
            </Button>
          </div>
          <Space wrap className="connections-import-meta">
            <span>Target bucket</span>
            <Select
              value={importBucket || undefined}
              onChange={setImportBucket}
              style={{ width: 200 }}
              placeholder="PoolA"
              options={bucketTagOptions.length ? bucketTagOptions : [{ value: importBucket || "PoolA", label: importBucket || "PoolA" }]}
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
            <div>
              <h3 className="connections-section-title">{`Connection pool (${poolSize} users)`}</h3>
              <p className="connections-filter-hint">{filterLabel}</p>
            </div>
            <Space wrap className="connections-table-filters">
              <Input
                allowClear
                prefix={<SearchOutlined />}
                placeholder="Search name or email"
                value={poolSearch}
                onChange={(e) => setPoolSearch(e.target.value)}
                className="connections-pool-search"
                aria-label="Search connection pool"
              />
              <Select
                value={currentSelection}
                style={{ width: 180 }}
                onChange={setCurrentSelection}
                options={bucketOptions}
                placeholder="Filter by bucket"
              />
            </Space>
          </div>
          {poolSize === 0 ? (
            <p className="connections-empty">
              No connections yet. Search by email above or import a Master spreadsheet.
            </p>
          ) : filteredRows.length === 0 ? (
            <p className="connections-empty">
              No matches for this bucket or search. Clear search or change the bucket filter.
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

      <Modal
        title="Import summary"
        className="connections-import-summary-modal"
        open={Boolean(importSummary)}
        onCancel={() => setImportSummary(null)}
        footer={[
          <Button key="close" type="primary" onClick={() => setImportSummary(null)}>
            Close
          </Button>,
        ]}
        width={800}
        destroyOnClose
      >
        {importSummary && (() => {
          const invalidImportRows = buildInvalidImportRows(importSummary);
          const committed = importSummary.importCommitted === true;
          const hasInvalid = importSummary.invalidEntries > 0;
          return (
            <div className="import-summary-modal">
              {committed ? (
                <Alert
                  type="success"
                  showIcon
                  className="import-summary-alert"
                  message="Import saved to your connection pool."
                />
              ) : hasInvalid ? (
                <Alert
                  type="error"
                  showIcon
                  className="import-summary-alert"
                  message="Nothing was saved. Fix every invalid row and upload again."
                />
              ) : null}

              <div className="import-summary-stats">
                <div className="import-summary-stat">
                  <span className="import-summary-stat-label">Valid rows</span>
                  <span className="import-summary-stat-value import-summary-stat-value--ok">
                    {importSummary.validEntries}
                  </span>
                </div>
                <div className="import-summary-stat">
                  <span className="import-summary-stat-label">Invalid rows</span>
                  <span
                    className={`import-summary-stat-value${
                      hasInvalid ? " import-summary-stat-value--bad" : ""
                    }`}
                  >
                    {importSummary.invalidEntries}
                  </span>
                </div>
              </div>

              {importSummary.duplicateEmails?.length > 0 && (
                <Alert
                  type="warning"
                  showIcon
                  className="import-summary-alert"
                  message={`Duplicate emails in file: ${importSummary.duplicateEmails.join(", ")}`}
                />
              )}

              {invalidImportRows.length > 0 && (
                <section className="import-summary-section">
                  <h4 className="import-summary-section-title">Invalid entries</h4>
                  <Table
                    size="small"
                    className="import-summary-table"
                    pagination={{ pageSize: 8, showSizeChanger: true, size: "small" }}
                    rowKey="key"
                    dataSource={invalidImportRows}
                    scroll={{ y: 280 }}
                    columns={[
                      { title: "Row #", dataIndex: "row", key: "row", width: 72 },
                      { title: "Email", dataIndex: "email", key: "email", width: 200 },
                      {
                        title: "Reason",
                        dataIndex: "reasons",
                        key: "reasons",
                        render: (text) => (
                          <span className="import-summary-reason">{text}</span>
                        ),
                      },
                    ]}
                  />
                </section>
              )}

              {importSummary.createdUsers?.length > 0 && (
                <section className="import-summary-section">
                  <h4 className="import-summary-section-title">
                    New accounts — share each temporary password once
                  </h4>
                  <Table
                    size="small"
                    className="import-summary-table"
                    pagination={{ pageSize: 8, showSizeChanger: true, size: "small" }}
                    rowKey="email"
                    dataSource={importSummary.createdUsers}
                    scroll={{ y: 280 }}
                    columns={[
                      { title: "Email", dataIndex: "email", key: "email", width: 220 },
                      {
                        title: "Temporary password",
                        dataIndex: "temporaryPassword",
                        key: "temp",
                        render: (pw) => <code className="import-summary-password">{pw}</code>,
                      },
                    ]}
                  />
                </section>
              )}
            </div>
          );
        })()}
      </Modal>
    </AuctioneerLayout>
  );
};

export default PlayerConnections;