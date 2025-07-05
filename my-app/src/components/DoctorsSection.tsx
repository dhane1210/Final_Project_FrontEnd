import { Box, Avatar, Text, VStack, Heading, SimpleGrid } from '@chakra-ui/react'

const DoctorCard = ({ name, title }: { name: string, title: string }) => (
  <Box borderWidth="1px" borderRadius="xl" p={4} bg="white" shadow="sm">
    <VStack spacing={2}>
      <Avatar name={name} size="xl" />
      <Text fontWeight="bold">{name}</Text>
      <Text fontSize="sm" color="gray.500">{title}</Text>
    </VStack>
  </Box>
)

const DoctorsSection = () => {
  const doctors = [
    { name: "Dr. Ruwan Perera", title: "Clinical Psychologist" },
    { name: "Dr. Sahan Fernando", title: "Child Therapist" },
    { name: "Dr. Hasini Silva", title: "Mental Health Expert" }
  ]

  return (
    <Box id="doctors" py={10} px={4} bg="gray.50">
      <Heading size="lg" mb={6} textAlign="center">Meet Our Doctors</Heading>
      <SimpleGrid columns={[1, 2, 3]} spacing={6}>
        {doctors.map((d) => <DoctorCard key={d.name} {...d} />)}
      </SimpleGrid>
    </Box>
  )
}

export default DoctorsSection
