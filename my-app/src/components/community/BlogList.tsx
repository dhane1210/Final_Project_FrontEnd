import {
    Box, Heading, Text, Link, Flex, Avatar, Stack
  } from "@chakra-ui/react";
  
  const blogs = [
    {
      id: 1,
      title: "Managing Triggers in Daily Life",
      author: "Dr. Ruwan Silva",
      time: "2 days ago",
      excerpt: "Triggers can sneak up on us... Here's a 3-step grounding technique I recommend.",
    },
    {
      id: 2,
      title: "Journaling to Heal",
      author: "Volunteer Psychologist",
      time: "5 days ago",
      excerpt: "Expressive writing is a powerful tool. Here's how you can start journaling effectively.",
    },
  ];
  
  const BlogList = () => {
    return (
      <Box mb={6}>
        <Heading size="md" mb={4}>Community Blogs</Heading>
        <Stack spacing={5}>
          {blogs.map(blog => (
            <Box key={blog.id} p={4} bg="white" borderRadius="md" boxShadow="base">
              <Link href="#" fontSize="lg" fontWeight="bold" color="teal.600">{blog.title}</Link>
              <Text fontSize="sm" color="gray.600">{blog.excerpt}</Text>
              <Flex mt={3} align="center">
                <Avatar size="xs" name={blog.author} mr={2} />
                <Text fontSize="sm" color="gray.600">{blog.author} • {blog.time}</Text>
              </Flex>
            </Box>
          ))}
        </Stack>
      </Box>
    );
  };
  
  export default BlogList;
  