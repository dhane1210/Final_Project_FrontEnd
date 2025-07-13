import { Box, Text, Stack } from "@chakra-ui/react";

const Footer = () => {
  return (
    <Box bg="gray.100" py={4} mt={10}>
      <Stack direction="row" justify="center">
        <Text fontSize="sm" color="gray.600">
          © {new Date().getFullYear()} Mindful. All rights reserved.
        </Text>
      </Stack>
    </Box>
  );
};

export default Footer;
