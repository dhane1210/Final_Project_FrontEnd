import { Box, Button, Heading, Text, VStack } from "@chakra-ui/react";
import { useNavigate } from "react-router-dom";

const QuizIntroSection = () => {
  const navigate = useNavigate();

  return (
    <Box bg="gray.100" py={20} px={6} textAlign="center">
      <VStack spacing={6} maxW="3xl" mx="auto">
        <Heading>Start Your Mental Health Check</Heading>
        <Text fontSize="lg" color="gray.700">
          Take our short 8-question quiz to assess your current mental state and get matched with suitable communities and doctors.
        </Text>
        <Button
          colorScheme="teal"
          size="lg"
          onClick={() => navigate("/quiz")}
        >
          Take the Quiz
        </Button>
      </VStack>
    </Box>
  );
};

export default QuizIntroSection;
