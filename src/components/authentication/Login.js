import React, { useEffect } from "react";
import { LockOutlined, UserOutlined, EyeInvisibleOutlined, EyeTwoTone } from '@ant-design/icons';
import { Button, Checkbox, Form, Input } from 'antd';
import { Link, useNavigate } from 'react-router-dom';
import { LOGIN } from "../../graphql/mutations/userMutations";
import { useMutation } from '@apollo/client';
import { setItem } from "../../utils/localStore";
import { useAuthContext } from "../../hooks/useAuthContext";
import { toast } from "react-toastify";
import './Auth.scss';

const loginErrorMessage = (error) => {
  const gqlMsg = error?.graphQLErrors?.[0]?.message;
  const raw = gqlMsg || error?.message || "Login failed.";
  if (raw === "Incorrect User Password" || raw === "Invalid User Email") {
    return "Incorrect email or password.";
  }
  return raw.replace(/^ApolloError:\s*/i, "");
};

const Login = () => {
  const navigate = useNavigate();
  const { user, dispatch } = useAuthContext();
  const [loginUser, { data, loading, error }] = useMutation(LOGIN, {
    onError: (err) => {
      toast.error(loginErrorMessage(err));
    },
  });

  const handleLogin = (values) => {
    loginUser({
      variables: {
        email: (values.email || "").trim().toLowerCase(),
        password: values.password,
      },
    });
  };

  useEffect(() => {
    if (user?.user) {
      navigate("/");
    }
  }, [user])

  useEffect(() => {
    if (!error && !loading && data && data.loginUser && data.loginUser.token) {
      setItem(data.loginUser.token, "auth_token")
      dispatch({ type: 'LOGIN', payload: { user: data.loginUser.userData } })
      if (data.loginUser.requiresPasswordChange) {
        navigate("/change-password", { replace: true });
      } else {
        navigate("/");
      }
    }
  }, [data, error, loading, dispatch, navigate]);

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <h1 className="brand-title">Fantasy <span>Hammer</span></h1>
          <p className="brand-subtitle">Authorized Access Only</p>
        </div>
        
        <Form
          name="normal_login"
          className="auth-form"
          initialValues={{ remember: true }}
          onFinish={handleLogin}
          layout="vertical"
        >
          <Form.Item
            name="email"
            rules={[{ required: true, message: 'Please input your email!' }]}
          >
            <Input 
              prefix={<UserOutlined />} 
              placeholder="Email Address" 
            />
          </Form.Item>
          <Form.Item
            name="password"
            rules={[{ required: true, message: 'Please input your Password!' }]}
          >
            <Input.Password
              prefix={<LockOutlined />}
              placeholder="Password"
              iconRender={(visible) => (visible ? <EyeTwoTone /> : <EyeInvisibleOutlined />)}
            />
          </Form.Item>

          <Form.Item>
            <Button 
              type="primary" 
              htmlType="submit" 
              className="auth-button"
              loading={loading}
            >
              Log in
            </Button>
          </Form.Item>
        </Form>
        
        <div className="auth-footer">
          <span>New to the league?</span>
          <Link to="/register">Apply for access</Link>
        </div>
      </div>
    </div>
  );
};

export default Login;
