import {
    Box,
    Heading,
    SimpleGrid,
    Text,
    Button,
    Image,
  } from "@chakra-ui/react";
  
  const dummyCommunities = [
    {
      name: "Veterans with PTSD",
      description: "A safe space for military personnel to heal and share.",
      image: "/images/ptsd.jpg",
    },
    {
      name: "Depression Support Group",
      description: "You are not alone. Share, learn and grow together.",
      image: "/images/depression.jpg",
    },
    {
      name: "Youth Anxiety Forum",
      description: "Help teens and young adults cope and thrive.",
      image: "/images/anxiety.jpg",
    },
  ];
  
  const CommunityPreview = () => {
    return (
      <Box py={16} px={6} maxW="7xl" mx="auto">
        <Heading textAlign="center" mb={12}>
          Explore Popular Communities
        </Heading>
        <SimpleGrid columns={{ base: 1, md: 3 }} spacing={8}>
          {dummyCommunities.map((c, index) => (
            <Box
              key={index}
              bg="white"
              borderRadius="md"
              overflow="hidden"
              boxShadow="md"
            >
              <Image src={c.image} alt={c.name} objectFit="cover" height="180px" width="100%" />
              <Box p={5}>
                <Heading fontSize="lg" mb={2}>
                  {c.name}
                </Heading>
                <Text fontSize="sm" color="gray.600" mb={4}>
                  {c.description}
                </Text>
                <Button size="sm" colorScheme="teal">
                  Join Community
                </Button>
              </Box>
            </Box>
          ))}
        </SimpleGrid>
      </Box>
    );
  };
  
  export default CommunityPreview;
  