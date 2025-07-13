import { Box, Heading, Text, Center, Icon } from "@chakra-ui/react";
import { ChatIcon } from "@chakra-ui/icons";

const SidebarChatPlaceholder = () => {
  return (
    <Box bg="gray.50" p={5} borderRadius="md" boxShadow="base">
      <Center flexDirection="column">
        <Icon as={ChatIcon} boxSize={8} color="gray.400" mb={2} />
        <Heading fontSize="md">Community Chat</Heading>
        <Text fontSize="sm" color="gray.500">Coming soon! You'll be able to chat with peers and doctors here.</Text>
      </Center>
    </Box>
  );
};

export default SidebarChatPlaceholder;
