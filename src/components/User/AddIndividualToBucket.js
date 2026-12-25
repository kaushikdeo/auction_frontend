import React, { useEffect, useState } from "react";
import { Button, Input, Select, Space, message } from "antd";
import { UserAddOutlined } from "@ant-design/icons";
import { useLazyQuery, useMutation } from "@apollo/client";
import { SEARCH_USERS_BY_EMAIL } from "../../graphql/queries/userQueries";
import { ADD_CONNECTIONS } from "../../graphql/mutations/userMutations";
import { GET_LOGGED_IN_USER } from "../../graphql/queries/userQueries";

const AddIndividualToBucket = ({
  bucketOptions = [],
  defaultBucket = "",
  connectionUserIds = new Set(),
  onAdded,
}) => {
  const [email, setEmail] = useState("");
  const [targetBucket, setTargetBucket] = useState(defaultBucket || "");
  const [matchedUser, setMatchedUser] = useState(null);
  const [searchUsers, { loading: searching }] = useLazyQuery(SEARCH_USERS_BY_EMAIL);
  const [addConnections, { loading: adding }] = useMutation(ADD_CONNECTIONS, {
    refetchQueries: [{ query: GET_LOGGED_IN_USER }],
    awaitRefetchQueries: true,
  });

  const bucketSelectOptions = bucketOptions.filter((o) => o.value !== "ALL");

  useEffect(() => {
    if (defaultBucket) setTargetBucket(defaultBucket);
  }, [defaultBucket]);

  const handleLookup = async () => {
    const q = email.trim();
    if (q.length < 3) {
      message.warning("Enter at least 3 characters to search.");
      return;
    }
    setMatchedUser(null);
    try {
      const { data } = await searchUsers({ variables: { email: q } });
      const list = data?.searchUsers || [];
      const exact = list.find((u) => u.email?.toLowerCase() === q.toLowerCase());
      const pick = exact || (list.length === 1 ? list[0] : null);
      if (!pick) {
        message.error(
          list.length > 1
            ? "Multiple users match. Use the full email address."
            : "No user found. They must register first, or use Master import to create accounts."
        );
        return;
      }
      setMatchedUser(pick);
      if (!targetBucket && bucketSelectOptions[0]) {
        setTargetBucket(bucketSelectOptions[0].value);
      }
    } catch {
      message.error("Search failed.");
    }
  };

  const handleAddToBucket = async () => {
    const bucket = (targetBucket || "").trim();
    if (!bucket) {
      message.warning("Choose a bucket.");
      return;
    }
    if (!matchedUser?.userId) {
      message.warning("Search for a user first.");
      return;
    }
    try {
      const result = await addConnections({
        variables: {
          userIds: [matchedUser.userId],
          connectionBucket: [bucket],
        },
      });
      if (result.data?.addConnections) {
        const inPool = connectionUserIds.has(matchedUser.userId);
        message.success(
          inPool
            ? `Added bucket "${bucket}" to ${matchedUser.email}.`
            : `Added ${matchedUser.email} to your pool with bucket "${bucket}".`
        );
        setEmail("");
        setMatchedUser(null);
        onAdded?.();
      } else {
        message.error("Could not add to bucket.");
      }
    } catch {
      message.error("Could not add to bucket.");
    }
  };

  return (
    <div className="add-individual-bucket">
      <Space wrap align="start" className="add-individual-bucket-row">
        <Input
          type="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setMatchedUser(null);
          }}
          onPressEnter={handleLookup}
          placeholder="Player email"
          className="add-individual-bucket-email"
          style={{ width: 260 }}
        />
        <Select
          showSearch
          placeholder="Target bucket"
          value={targetBucket || undefined}
          onChange={setTargetBucket}
          options={bucketSelectOptions}
          style={{ width: 200 }}
          optionFilterProp="label"
        />
        <Button loading={searching} onClick={handleLookup}>
          Find user
        </Button>
      </Space>
      {matchedUser && (
        <div className="add-individual-bucket-match">
          <span>
            {matchedUser.firstName} {matchedUser.lastName} · {matchedUser.email}
          </span>
          <Button
            type="primary"
            icon={<UserAddOutlined />}
            loading={adding}
            onClick={handleAddToBucket}
          >
            Add to bucket
          </Button>
        </div>
      )}
    </div>
  );
};

export default AddIndividualToBucket;