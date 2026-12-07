import { Box, Divider, Heading, Spinner } from "@chakra-ui/react";
import DoctorOverviewCard from "../doctor/DoctorOverviewCard";
import CommunitiesCreatedTable from "../doctor/CommunitiesCreatedTable";
import CreateCommunityForm from "../doctor/CreateCommunityForm";
import { useDoctorProfile } from "../../hooks/useDoctorProfile";

const DoctorProfilePage = () => {
  const { loading, profile, communities } = useDoctorProfile();

  if (loading) return <Spinner size="xl" />;
  if (!profile) return <Box>No profile found.</Box>;

  return (
    <Box p={8}>
      <Heading mb={4}>Doctor Profile</Heading>
      <DoctorOverviewCard profile={profile} />
      <CreateCommunityForm onCreated={() => window.location.reload()} />
      <Divider my={6} />
      <CommunitiesCreatedTable communities={communities} />

    </Box>
  );
};

export default DoctorProfilePage;
