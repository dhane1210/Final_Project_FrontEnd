import { Box, Heading, List, ListItem, Text } from "@chakra-ui/react";

const JoinedCommunities = () => {
  const communities = ["Anxiety Support", "Positive Thoughts", "Youth Talk"];

  return (
    <Box>
      <Heading size="md" mb={3}>Joined Communities</Heading>
      <List spacing={2}>
        {communities.map((c, i) => (
          <ListItem key={i}>
            <Text>• {c}</Text>
          </ListItem>
        ))}
      </List>
    </Box>
  );
};

export default JoinedCommunities;
