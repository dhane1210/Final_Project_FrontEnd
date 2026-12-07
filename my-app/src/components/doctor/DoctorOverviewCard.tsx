import { Avatar, Badge, Box, Flex, Spinner, Text } from "@chakra-ui/react";
import type { DoctorProfile } from "../../hooks/types";

interface Props {
  profile: DoctorProfile;
}

const DoctorOverviewCard: React.FC<Props> = ({ profile }) => {
  return (
    <Flex p={5} bg="gray.50" borderRadius="md" boxShadow="md" align="center" gap={6}>
      <Avatar name={profile.user.username} size="xl" />
      <Box>
        <Text fontSize="xl" fontWeight="bold">{profile.user.username}</Text>
        <Text color="gray.600">Email: {profile.user.email}</Text>
        <Text mt={2}>Specialty: {profile.specialty}</Text>
        <Text>License No: {profile.licenseNo}</Text>
        <Badge mt={2} colorScheme="purple">XP: {profile.xpPoints}</Badge>
        <Badge mt={2} ml={2} colorScheme="green">Rank: {profile.badgeTier}</Badge>
      </Box>
    </Flex>
  );
};

export default DoctorOverviewCard;
