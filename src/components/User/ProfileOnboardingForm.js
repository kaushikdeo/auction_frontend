import React, { memo, useState } from "react";
import { Form, Input, Select, Button } from "antd";
import { useMutation } from "@apollo/client";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { UPDATE_USER_INFO } from "../../graphql/mutations/userMutations";
import { GET_LOGGED_IN_USER } from "../../graphql/queries/userQueries";
import "./stubInfoPage.scss";

const ProfileOnboardingForm = ({
  title,
  description,
  defaultRole,
  redirectPath,
  variant = "standalone",
}) => {
  const [form] = Form.useForm();
  const navigate = useNavigate();
  const [updateUserinfo, { loading }] = useMutation(UPDATE_USER_INFO, {
    refetchQueries: [{ query: GET_LOGGED_IN_USER }],
  });
  const [submitted, setSubmitted] = useState(false);

  const onFinish = async (values) => {
    try {
      await updateUserinfo({
        variables: {
          additionalUserInfoInput: {
            age: values.age ? Number(values.age) : undefined,
            gender: values.gender,
            battingHand: values.battingHand,
            bowlingStyle: values.bowlingStyle,
            role: defaultRole ? [defaultRole] : undefined,
          },
        },
      });
      setSubmitted(true);
      toast.success("Profile updated.");
      navigate(redirectPath);
    } catch {
      toast.error("Could not save profile.");
    }
  };

  const card = (
    <div className={`stub-info-card profile-onboarding-card${variant === "embedded" ? " profile-onboarding-card--embedded" : ""}`}>
      {variant === "standalone" && title ? <h1>{title}</h1> : null}
      <p>{description}</p>
      <Form form={form} layout="vertical" onFinish={onFinish} disabled={submitted}>
          <Form.Item name="age" label="Age" rules={[{ required: true }]}>
            <Input type="number" min={10} max={80} />
          </Form.Item>
          <Form.Item name="gender" label="Gender" rules={[{ required: true }]}>
            <Select
              options={[
                { value: "Male", label: "Male" },
                { value: "Female", label: "Female" },
                { value: "Others", label: "Others" },
              ]}
            />
          </Form.Item>
          <Form.Item name="battingHand" label="Batting hand" rules={[{ required: true }]}>
            <Select
              options={[
                { value: "Right", label: "Right" },
                { value: "Left", label: "Left" },
              ]}
            />
          </Form.Item>
          <Form.Item name="bowlingStyle" label="Bowling style">
            <Select
              allowClear
              options={[
                { value: "RightMedium", label: "Right medium" },
                { value: "LeftMedium", label: "Left medium" },
                { value: "RightFast", label: "Right fast" },
                { value: "LeftFast", label: "Left fast" },
              ]}
            />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={loading}>
            Save and continue
          </Button>
        </Form>
    </div>
  );

  if (variant === "embedded") {
    return card;
  }

  return <div className="stub-info-page">{card}</div>;
};

export default memo(ProfileOnboardingForm);