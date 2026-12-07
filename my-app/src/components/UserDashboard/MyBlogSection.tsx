import { Box, Heading, Text, VStack } from "@chakra-ui/react";
import type { BlogPost } from "../../hooks/useUserDashboard";

interface MyBlogSectionProps {
  posts: BlogPost[];
}

const MyBlogSection = ({ posts }: MyBlogSectionProps) => (
  <Box>
    <Heading size="md" mb={2}>My Blog Entries</Heading>
    <VStack align="start" spacing={1}>
      {posts.length === 0 ? (
        <Text>No entries yet</Text>
      ) : (
        posts.map((post) => (
          <Text key={post.id}>{post.createdAt.slice(0, 10)} - {post.title}</Text>
        ))
      )}
    </VStack>
  </Box>
);

export default MyBlogSection;
