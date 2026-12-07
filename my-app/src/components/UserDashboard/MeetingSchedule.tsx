import { Box, Heading, Text, VStack } from "@chakra-ui/react";
import type { Meeting } from "../../hooks/useUserDashboard";

interface MeetingScheduleProps {
  meetings: Meeting[];
}

const MeetingSchedule = ({ meetings }: MeetingScheduleProps) => (
  <Box>
    <Heading size="md" mb={2}>Community Meetings</Heading>
    <VStack align="start" spacing={1}>
      {meetings.length === 0 ? (
        <Text>No meetings scheduled</Text>
      ) : (
        meetings.map((m) => (
          <Text key={m.id}>{m.date} – {m.topic}</Text>
        ))
      )}
    </VStack>
  </Box>
);

export default MeetingSchedule;
