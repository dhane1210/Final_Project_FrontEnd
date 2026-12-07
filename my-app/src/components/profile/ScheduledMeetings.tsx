import { Box, Heading, VStack, Text } from "@chakra-ui/react";

const ScheduledMeetings = () => {
  const meetings = [
    { date: "2025-07-20", time: "10:00 AM", title: "Weekly Group Therapy" },
    { date: "2025-07-22", time: "4:30 PM", title: "Consultation with Dr. Silva" },
  ];

  return (
    <Box>
      <Heading size="md" mb={3}>Scheduled Meetings</Heading>
      <VStack align="start" spacing={2}>
        {meetings.map((m, i) => (
          <Text key={i}>
            📅 {m.date} at {m.time} – {m.title}
          </Text>
        ))}
      </VStack>
    </Box>
  );
};

export default ScheduledMeetings;
