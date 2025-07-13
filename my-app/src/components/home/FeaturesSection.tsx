import { Box, Heading, SimpleGrid, Text, VStack, Icon } from "@chakra-ui/react";
// import { FaBrain, FaUsers, FaVideo } from "react-icons/fa";

const features = [
  {
    // icon: FaBrain,
    title: "Mental Health Focused",
    description:
      "Special communities for PTSD, Depression, Anxiety and more, monitored by certified professionals.",
  },
  {
    // icon: FaUsers,
    title: "Community Interaction",
    description:
      "Engage in blog posts, like and comment, and share thoughts with others facing similar challenges.",
  },
  {
    // icon: FaVideo,
    title: "Live Video Sessions",
    description:
      "Join regular group sessions or schedule 1:1 calls with ranked doctors and consultants.",
  },
];

const FeaturesSection = () => {
  return (
    <Box py={16} px={8} maxW="7xl" mx="auto">
      <Heading textAlign="center" mb={12}>
        Why Join Mindful?
      </Heading>
      <SimpleGrid columns={{ base: 1, md: 3 }} spacing={10}>
        {features.map((feature, index) => (
          <VStack key={index} spacing={4} align="start">
            <Icon boxSize={8} color="teal.500" />
            <Heading fontSize="xl">{feature.title}</Heading>
            <Text color="gray.600">{feature.description}</Text>
          </VStack>
        ))}
      </SimpleGrid>
    </Box>
  );
};

export default FeaturesSection;
