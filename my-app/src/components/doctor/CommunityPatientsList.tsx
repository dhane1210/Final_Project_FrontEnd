import { List, ListItem, Avatar, Text, HStack } from "@chakra-ui/react";

interface Props {
  communityId: number;
}

const CommunityPatientsList: React.FC<Props> = ({ communityId }) => {
  // Dummy data
  const patients = [
    { id: 1, name: "John Doe" },
    { id: 2, name: "Alice Fernando" },
  ];

  return (
    <List spacing={3}>
      {patients.map((p) => (
        <ListItem key={p.id}>
          <HStack>
            <Avatar name={p.name} size="sm" />
            <Text>{p.name}</Text>
          </HStack>
        </ListItem>
      ))}
    </List>
  );
};

export default CommunityPatientsList;
