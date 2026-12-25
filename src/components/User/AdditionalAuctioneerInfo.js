import React from "react";
import AuctioneerLayout from "../Dashbaord/AuctioneerLayout";
import ProfileOnboardingForm from "./ProfileOnboardingForm";

const AdditionalAuctioneerInfo = () => (
  <AuctioneerLayout
    activeNav="profile"
    title="Auctioneer profile"
    subtitle="Account details"
  >
    <ProfileOnboardingForm
      variant="embedded"
      description="Confirm your account details. You can manage connections and auctions from the dashboard."
      defaultRole="Auctioneer"
      redirectPath="/auctioneerDashboard"
    />
  </AuctioneerLayout>
);

export default AdditionalAuctioneerInfo;