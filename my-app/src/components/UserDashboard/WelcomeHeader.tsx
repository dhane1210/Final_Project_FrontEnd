import { Box, Heading, Text } from "@chakra-ui/react";

interface WelcomeHeaderProps {
  name: string;
}

const WelcomeHeader = ({ name }: WelcomeHeaderProps) => (
  <Box>
    <Heading size="lg">Welcome back, {name} 👋</Heading>
    <Text color="gray.600">Here's your dashboard summary</Text>
  </Box>
);

export default WelcomeHeader;
