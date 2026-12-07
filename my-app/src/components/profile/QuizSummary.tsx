// components/profile/QuizSummary.tsx
import { Box, Heading, Text } from "@chakra-ui/react";

const QuizSummary = () => {
  const lastQuiz = {
    score: 6,
    total: 10,
    mentalStatus: "Mild Anxiety",
    date: "2025-07-10",
  };

  return (
    <Box>
      <Heading size="md" mb={3}>Your Last Quiz Summary</Heading>
      <Text>🧠 Score: {lastQuiz.score}/{lastQuiz.total}</Text>
      <Text>Status: {lastQuiz.mentalStatus}</Text>
      <Text>Taken on: {lastQuiz.date}</Text>
    </Box>
  );
};

export default QuizSummary;
