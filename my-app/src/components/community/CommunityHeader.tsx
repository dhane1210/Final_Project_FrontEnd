import { Box, Flex, Heading, Text, Avatar, Badge } from "@chakra-ui/react";

const CommunityHeader = () => {
  return (
    <Box
      bg="gray.100"
      borderRadius="md"
      p={6}
      mb={6}
      backgroundImage="url('https://source.unsplash.com/1200x300/?mental,calm')"
      backgroundSize="cover"
      backgroundPosition="center"
    >
      <Flex direction="column" bg="rgba(255,255,255,0.8)" p={4} borderRadius="md">
        <Heading fontSize="2xl" color="gray.800">Healing Together: PTSD Warriors</Heading>
        <Flex mt={2} align="center">
          <Avatar size="sm" name="Dr. S. Jayasinghe" mr={2} />
          <Text fontWeight="medium">Dr. S. Jayasinghe</Text>
          <Badge colorScheme="purple" ml={2}>Senior Consultant</Badge>
        </Flex>
        <Text fontSize="sm" color="gray.700" mt={1}>432 members</Text>
      </Flex>
    </Box>
  );
};

export default CommunityHeader;
