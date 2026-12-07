import { Box, Heading, Text, VStack } from "@chakra-ui/react";
import type { Appointment } from "../../hooks/useUserDashboard";

interface AppointmentsProps {
  data: Appointment[];
}

const Appointments = ({ data }: AppointmentsProps) => (
  <Box>
    <Heading size="md" mb={2}>Upcoming Appointments</Heading>
    <VStack align="start" spacing={1}>
      {data.length === 0 ? (
        <Text>No appointments scheduled</Text>
      ) : (
        data.map((a) => (
          <Text key={a.id}>{a.date} – {a.title} with {a.doctor}</Text>
        ))
      )}
    </VStack>
  </Box>
);

export default Appointments;
