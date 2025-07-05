import { Box, Text, VStack, Heading } from '@chakra-ui/react'

const Testimonials = () => {
  return (
    <Box py={10} px={4} bg="blue.50">
      <Heading size="lg" textAlign="center" mb={6}>What Our Users Say</Heading>
      <VStack spacing={4}>
        <Text>"This platform helped me find a doctor when I needed it most."</Text>
        <Text>"The communities are supportive and truly helpful."</Text>
      </VStack>
    </Box>
  )
}

export default Testimonials
