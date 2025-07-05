import { Box, Button, Heading, VStack, Text } from '@chakra-ui/react'

const CallToAction = () => {
  return (
    <Box py={10} textAlign="center">
      <VStack spacing={4}>
        <Heading size="lg">Ready to take the next step?</Heading>
        <Text>Join our supportive community today.</Text>
        <Button colorScheme="blue" size="lg">Get Started</Button>
      </VStack>
    </Box>
  )
}

export default CallToAction
