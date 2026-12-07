import {
    Table,
    Thead,
    Tbody,
    Tr,
    Th,
    Td,
    Button,
    useDisclosure,
  } from "@chakra-ui/react";
  import { useState } from "react";
  import CommunityDetailsDrawer from "./CommunityDetailsDrawer";
  
  type Community = {
    id: number;
    name: string;
    patients: number;
    meetings: number;
  };
  
  interface Props {
    communities: Community[];
  }
  
  const CommunitiesCreatedTable: React.FC<Props> = ({ communities }) => {
    const [selectedCommunity, setSelectedCommunity] = useState<Community | null>(null);
    const { isOpen, onOpen, onClose } = useDisclosure();
  
    const handleView = (community: Community) => {
      setSelectedCommunity(community);
      onOpen();
    };
  
    return (
      <>
        <Table variant="simple">
          <Thead>
            <Tr>
              <Th>Name</Th>
              <Th>Patients</Th>
              <Th>Meetings</Th>
              <Th>Actions</Th>
            </Tr>
          </Thead>
          <Tbody>
            {communities.map((c) => (
              <Tr key={c.id}>
                <Td>{c.name}</Td>
                <Td>{c.patients}</Td>
                <Td>{c.meetings}</Td>
                <Td>
                  <Button size="sm" onClick={() => handleView(c)}>View</Button>
                </Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
  
        <CommunityDetailsDrawer
          isOpen={isOpen}
          onClose={onClose}
          community={selectedCommunity}
        />
      </>
    );
  };
  
  export default CommunitiesCreatedTable;
  