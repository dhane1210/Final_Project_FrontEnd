import { Box, Heading, Text, Button, VStack } from '@chakra-ui/react'

const HeroSection = () => {
  return (
    <Box bg="blue.100" py={20} textAlign="center">
      <VStack spacing={4}>
        <Heading size="2xl" color="blue.800">Welcome to Mindful</Heading>
        <Text fontSize="lg" color="blue.700">
          Your journey to better mental health begins here.
        </Text>
        <Button colorScheme="blue" size="lg">Join a Community</Button>
      </VStack>
    </Box>
  )
}

export default HeroSection
