import React, { useEffect } from "react";
import { Button, Form, Input, message } from "antd";
import { useMutation } from "@apollo/client";
import { useNavigate, useLocation } from "react-router-dom";
import { authReturnPath } from "../../utils/authRedirect";
import { CHANGE_PASSWORD } from "../../graphql/mutations/userMutations";
import { GET_LOGGED_IN_USER } from "../../graphql/queries/userQueries";
import { useAuthContext } from "../../hooks/useAuthContext";
import "./Auth.scss";

const ChangePassword = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, dispatch } = useAuthContext();
  const [changePassword, { loading }] = useMutation(CHANGE_PASSWORD, {
    refetchQueries: [{ query: GET_LOGGED_IN_USER }],
    awaitRefetchQueries: true,
  });

  useEffect(() => {
    if (!user?.user) {
      navigate("/login", { replace: true });
    }
  }, [user, navigate]);

  const onFinish = async (values) => {
    if (values.newPassword !== values.confirmPassword) {
      message.error("New passwords do not match.");
      return;
    }
    try {
      const result = await changePassword({
        variables: {
          currentPassword: values.currentPassword,
          newPassword: values.newPassword,
        },
      });
      if (result.data?.changePassword) {
        message.success("Password updated. You can continue.");
        dispatch({
          type: "LOGIN",
          payload: {
            user: { ...user.user, mustChangePassword: false },
          },
        });
        navigate(authReturnPath(location), { replace: true });
      }
    } catch (err) {
      message.error(err?.message || "Could not change password.");
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <h1 className="brand-title">Set your password</h1>
          <p className="brand-subtitle">Replace your temporary password to continue.</p>
        </div>
        <Form layout="vertical" onFinish={onFinish} className="auth-form">
          <Form.Item
            label="Current (temporary) password"
            name="currentPassword"
            rules={[{ required: true, message: "Required" }]}
          >
            <Input.Password />
          </Form.Item>
          <Form.Item
            label="New password"
            name="newPassword"
            rules={[{ required: true, min: 6, message: "At least 6 characters" }]}
          >
            <Input.Password />
          </Form.Item>
          <Form.Item
            label="Confirm new password"
            name="confirmPassword"
            rules={[{ required: true, message: "Required" }]}
          >
            <Input.Password />
          </Form.Item>
          <Button type="primary" htmlType="submit" block loading={loading}>
            Save password
          </Button>
        </Form>
      </div>
    </div>
  );
};

export default ChangePassword;