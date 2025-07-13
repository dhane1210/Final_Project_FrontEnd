import { Box, Heading, Text, Button, Stack } from "@chakra-ui/react";
import { Link as RouterLink } from "react-router-dom";

const HeroSection = () => {
  return (
    <Box
      textAlign="center"
      py={28}
      px={6}
      bgGradient="linear(to-br, teal.400, teal.600)"
      color="white"
    >
      <Heading fontSize={{ base: "3xl", md: "5xl" }} fontWeight="bold" mb={6}>
        A Safe Space for Every Mind 💬
      </Heading>
      <Text fontSize="xl" maxW="3xl" mx="auto" mb={8}>
        Join supportive communities led by mental health professionals, share your
        thoughts, and track your emotional well-being with our intelligent platform.
      </Text>
      <Stack direction="row" spacing={4} justify="center">
        <Button
          as={RouterLink}
          to="/auth"
          colorScheme="whiteAlpha"
          size="lg"
          variant="outline"
        >
          Get Started
        </Button>
        <Button
          as={RouterLink}
          to="/auth"
          colorScheme="whiteAlpha"
          size="lg"
        >
          Login
        </Button>
      </Stack>
    </Box>
  );
};

export default HeroSection;
