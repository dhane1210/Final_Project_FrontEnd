import { Box, Flex, Spinner } from "@chakra-ui/react";
import { useUserDashboard } from "../src/hooks/useUserDashboard";
import Sidebar from "../src/components/UserDashboard/Sidebar";
import MainContentArea from "../src/components/UserDashboard/MainContentArea";

const UserDashboard = () => {
  const { loading, communities, appointments, blogs, meetings, userName } =
    useUserDashboard();

  if (loading) return <Spinner size="xl" />;

  return (
    <Flex h="100vh" bg="gray.100">
      <Box w="20%" p={4} bg="white" boxShadow="md">
        <Sidebar communities={communities} />
      </Box>
      <Box flex="1" p={6} overflowY="auto">
        <MainContentArea
          appointments={appointments}
          blogs={blogs}
          meetings={meetings}
          userName={userName}
        />
      </Box>
    </Flex>
  );
};

export default UserDashboard;
