import { Box, Grid } from "@chakra-ui/react";
import CommunityHeader from "../src/components/community/CommunityHeader";
import CommunityStats from "../src/components/community/CommunityStats";
import PostList from "../src/components/community/PostList";
import BlogList from "../src/components/community/BlogList";
import SidebarChatPlaceholder from "../src/components/community/SidebarChatPlaceholder";

const Community = () => {
  return (
    <Box maxW="7xl" mx="auto" p={6}>
      <CommunityHeader />
      <CommunityStats />

      <Grid templateColumns={{ base: "1fr", lg: "3fr 1fr" }} gap={6} mt={6}>
        <Box>
          <PostList />
          <BlogList />
        </Box>
        <SidebarChatPlaceholder />
      </Grid>
    </Box>
  );
};

export default Community;