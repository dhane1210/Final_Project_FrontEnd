import { Box, Heading, Input, VStack, Text } from "@chakra-ui/react";

const CommunityChats = () => {
  return (
    <Box bg="white" p={4} rounded="md" shadow="md">
      <Heading size="md" mb={3}>Community Chats</Heading>
      <VStack spacing={3} align="start">
        <Text><strong>Yoga Community:</strong> “Remember to stretch before...”</Text>
        <Text><strong>Mindfulness Club:</strong> “How was your session today?”</Text>
      </VStack>
      <Input mt={4} placeholder="Send a message..." />
    </Box>
  );
};

export default CommunityChats;
