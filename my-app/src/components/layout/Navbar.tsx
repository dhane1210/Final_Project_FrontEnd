import {
  Box,
  Flex,
  HStack,
  IconButton,
  Button,
  useDisclosure,
  Stack,
  Text,
} from "@chakra-ui/react";
import { HamburgerIcon, CloseIcon } from "@chakra-ui/icons";
import { Link as RouterLink } from "react-router-dom";

const Navbar = () => {
  const { isOpen, onOpen, onClose } = useDisclosure();

  return (
    <Box bg="white" px={6} boxShadow="md">
      <Flex h={16} alignItems="center" justifyContent="space-between">
        <Text
          fontSize="xl"
          fontWeight="bold"
          color="teal.500"
          as={RouterLink}
          to="/"
        >
          � Mindful
        </Text>

        <IconButton
          size="md"
          icon={isOpen ? <CloseIcon /> : <HamburgerIcon />}
          aria-label="Toggle Menu"
          display={{ md: "none" }}
          onClick={isOpen ? onClose : onOpen}
          variant="ghost"
        />

        <HStack spacing={6} display={{ base: "none", md: "flex" }}>
          <Button variant="ghost" as={RouterLink} to="/">
            Home
          </Button>
          <Button variant="ghost" as={RouterLink} to="/auth">
            Login
          </Button>
          <Button variant="solid" colorScheme="teal" as={RouterLink} to="/auth">
            Get Started
          </Button>
        </HStack>
      </Flex>

      {isOpen && (
        <Box pb={4} display={{ md: "none" }}>
          <Stack spacing={4}>
            <Button as={RouterLink} to="/" variant="ghost">
              Home
            </Button>
            <Button as={RouterLink} to="/auth" variant="ghost">
              Login
            </Button>
            <Button as={RouterLink} to="/auth" variant="solid" colorScheme="teal">
              Get Started
            </Button>
          </Stack>
        </Box>
      )}
    </Box>
  );
};

export default Navbar;