import {  Flex, Spacer, Button, Link, Heading } from '@chakra-ui/react'

const Navbar = () => {
  return (
    <Flex p={4} bg="blue.50" shadow="sm" wrap="wrap" align="center">
      <Heading size="md" color="blue.700">Mindful</Heading>
      <Spacer />
      <Flex gap={4} wrap="wrap" mt={[2, 0]}>
        {['Home', 'About', 'Communities', 'Doctors', 'Quizzes'].map((item) => (
          <Link href={`#${item.toLowerCase()}`} fontWeight="medium" color="blue.600" key={item}>{item}</Link>
        ))}
        <Button colorScheme="blue" size="sm">Login</Button>
        <Button variant="outline" size="sm">Register</Button>
      </Flex>
    </Flex>
  )
}

export default Navbar
