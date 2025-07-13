import {
    Box, Heading, Text, Avatar, Flex, Stack, IconButton
  } from "@chakra-ui/react";
  import { FaHeart, FaRegCommentDots } from "react-icons/fa";
  
  const posts = [
    {
      id: 1,
      author: "Kasun Perera",
      content: "I’ve been having nightmares again... anyone else struggling lately?",
      time: "2 hours ago",
    },
    {
      id: 2,
      author: "Nuwani Silva",
      content: "This week's session helped me open up. Thank you everyone 🙏",
      time: "6 hours ago",
    },
  ];
  
  const PostList = () => {
    return (
      <Box mb={6}>
        <Heading size="md" mb={4}>Community Posts</Heading>
        <Stack spacing={5}>
          {posts.map(post => (
            <Box key={post.id} p={4} bg="gray.50" borderRadius="md" boxShadow="sm">
              <Flex align="center" mb={2}>
                <Avatar name={post.author} size="sm" mr={3} />
                <Text fontWeight="medium">{post.author}</Text>
                <Text fontSize="sm" color="gray.500" ml={2}>• {post.time}</Text>
              </Flex>
              <Text>{post.content}</Text>
              <Flex mt={3} gap={3}>
                <IconButton icon={<FaHeart />} aria-label="Like" variant="ghost" size="sm" />
                <IconButton icon={<FaRegCommentDots />} aria-label="Comment" variant="ghost" size="sm" />
              </Flex>
            </Box>
          ))}
        </Stack>
      </Box>
    );
  };
  
  export default PostList;
  