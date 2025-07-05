import { Box, Button, Text, Heading, VStack } from '@chakra-ui/react'

const QuizzesSection = () => {
  return (
    <Box id="quizzes" py={10} px={4}>
      <Heading size="lg" textAlign="center" mb={6}>Check Your Mental Health</Heading>
      <VStack spacing={4}>
        <Text fontSize="md">Take our guided quizzes to understand your mental state.</Text>
        <Button colorScheme="blue">Start Quiz</Button>
      </VStack>
    </Box>
  )
}

export default QuizzesSection
