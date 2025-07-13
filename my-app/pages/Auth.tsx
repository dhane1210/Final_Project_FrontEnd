import { Tabs, TabList, TabPanels, Tab, TabPanel, Box, Heading } from "@chakra-ui/react";
import LoginForm from "../src/components/auth/LoginForm";
import RegisterForm from "../src/components/auth/RegisterForm";

const Auth = () => {
  return (
    <Box maxW="md" mx="auto" mt={16} p={6} boxShadow="md" borderRadius="md" bg="white">
      <Heading textAlign="center" mb={6}>Welcome to Mindful</Heading>
      <Tabs variant="soft-rounded" colorScheme="teal" isFitted>
        <TabList mb="1em">
          <Tab>Login</Tab>
          <Tab>Register</Tab>
        </TabList>
        <TabPanels>
          <TabPanel><LoginForm /></TabPanel>
          <TabPanel><RegisterForm /></TabPanel>
        </TabPanels>
      </Tabs>
    </Box>
  );
};

export default Auth;