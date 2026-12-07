import { Box, Heading, Stack, Text } from "@chakra-ui/react";

const LatestChats = () => {
  const chats = [
    { sender: "Nuwani", msg: "Today’s session was great! ❤️" },
    { sender: "Kasun", msg: "Feeling better after sharing here." },
  ];

  return (
    <Box>
      <Heading size="md" mb={3}>Latest Community Chats</Heading>
      <Stack spacing={2}>
        {chats.map((c, i) => (
          <Text key={i}>
            <strong>{c.sender}:</strong> {c.msg}
          </Text>
        ))}
      </Stack>
    </Box>
  );
};

export default LatestChats;
