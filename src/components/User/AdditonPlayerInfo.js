import React from "react";
import ProfileOnboardingForm from "./ProfileOnboardingForm";

const AdditonPlayerInfo = () => (
  <ProfileOnboardingForm
    title="Complete player profile"
    description="Add playing details used in auctions and team views."
    defaultRole="Player"
    redirectPath="/playerDashboard"
  />
);

export default AdditonPlayerInfo;