import React, { memo } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "antd";
import "./stubInfoPage.scss";

const StubInfoPage = ({ title, description, primaryLabel, primaryPath, secondaryLabel, secondaryPath }) => {
  const navigate = useNavigate();
  return (
    <div className="stub-info-page">
      <div className="stub-info-card">
        <h1>{title}</h1>
        <p>{description}</p>
        <div className="stub-info-actions">
          <Button type="primary" onClick={() => navigate(primaryPath)}>
            {primaryLabel}
          </Button>
          {secondaryLabel && secondaryPath && (
            <Button onClick={() => navigate(secondaryPath)}>{secondaryLabel}</Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default memo(StubInfoPage);