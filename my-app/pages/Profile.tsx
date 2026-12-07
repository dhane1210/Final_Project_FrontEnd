import { Box, Container, Stack } from "@chakra-ui/react";
import ProfileHeader from "../src/components/profile/ProfileHeader";
import JoinedCommunities from "../src/components/profile/JoinedCommunities";
import ScheduledMeetings from "../src/components/profile/ScheduledMeetings";
import LatestChats from "../src/components/profile/LatestChats";
import QuizSummary from "../src/components/profile/QuizSummary";
import LogoutButton from "../src/components/profile/LogoutButton";
import React from "react";

const Profile = () => {
  return (
    <Container maxW="6xl" py={8}>
      <Stack spacing={6}>
        <ProfileHeader />
        <JoinedCommunities />
        <ScheduledMeetings />
        <LatestChats />
        <QuizSummary />
        <LogoutButton />
      </Stack>
    </Container>
  );
};

export default Profile;
