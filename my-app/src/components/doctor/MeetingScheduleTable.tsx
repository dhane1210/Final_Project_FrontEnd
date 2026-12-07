import { Table, Thead, Tbody, Tr, Th, Td } from "@chakra-ui/react";

interface Props {
  communityId: number;
}

const MeetingScheduleTable: React.FC<Props> = ({ communityId }) => {
  const meetings = [
    { date: "2025-07-20", topic: "Stress Relief Talk" },
    { date: "2025-07-25", topic: "Group Therapy Session" },
  ];

  return (
    <Table variant="striped">
      <Thead>
        <Tr>
          <Th>Date</Th>
          <Th>Topic</Th>
        </Tr>
      </Thead>
      <Tbody>
        {meetings.map((m, idx) => (
          <Tr key={idx}>
            <Td>{m.date}</Td>
            <Td>{m.topic}</Td>
          </Tr>
        ))}
      </Tbody>
    </Table>
  );
};

export default MeetingScheduleTable;
