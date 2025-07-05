import { Box, Heading, SimpleGrid, Text } from '@chakra-ui/react'

const CommunityCard = ({ name }: { name: string }) => (
  <Box borderWidth="1px" borderRadius="xl" p={4} bg="white" shadow="md">
    <Heading size="md" mb={2}>{name}</Heading>
    <Text fontSize="sm">Join others who share your path to healing.</Text>
  </Box>
)

const CommunitySection = () => {
  const communities = ['Anxiety Support', 'Depression Relief', 'Mindfulness Club', 'Youth Talk']

  return (
    <Box id="communities" py={10} px={4}>
      <Heading size="lg" mb={6} textAlign="center">Popular Communities</Heading>
      <SimpleGrid columns={[1, 2, 3]} spacing={6}>
        {communities.map((c) => <CommunityCard key={c} name={c} />)}
      </SimpleGrid>
    </Box>
  )
}

export default CommunitySection
