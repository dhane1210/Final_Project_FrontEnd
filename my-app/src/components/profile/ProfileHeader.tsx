import { Box, Flex, Avatar, Text, Badge } from "@chakra-ui/react";

const ProfileHeader = () => {
  const user = {
    name: "John Doe",
    email: "john@example.com",
    role: "USER",
    mentalState: "OK",
  };

  return (
    <Flex align="center" bg="gray.50" p={4} rounded="md" shadow="sm">
      <Avatar name={user.name} size="lg" mr={4} />
      <Box>
        <Text fontWeight="bold" fontSize="lg">{user.name}</Text>
        <Text fontSize="sm" color="gray.500">{user.email}</Text>
        <Flex gap={2} mt={2}>
          <Badge colorScheme="green">{user.role}</Badge>
          <Badge colorScheme="blue">Mental: {user.mentalState}</Badge>
        </Flex>
      </Box>
    </Flex>
  );
};

export default ProfileHeader;
