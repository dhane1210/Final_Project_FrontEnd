import {
    Drawer,
    DrawerOverlay,
    DrawerContent,
    DrawerHeader,
    DrawerBody,
    Text,
    Box,
    Divider,
  } from "@chakra-ui/react";
  import CommunityPatientsList from "../doctor/CommunityPatientsList";
  import MeetingScheduleTable from "../doctor/MeetingScheduleTable";
  
  type Community = {
    id: number;
    name: string;
  };
  
  interface Props {
    isOpen: boolean;
    onClose: () => void;
    community: Community | null;
  }
  
  const CommunityDetailsDrawer: React.FC<Props> = ({ isOpen, onClose, community }) => {
    if (!community) return null;
  
    return (
      <Drawer isOpen={isOpen} placement="right" onClose={onClose} size="lg">
        <DrawerOverlay />
        <DrawerContent>
          <DrawerHeader>{community.name} Details</DrawerHeader>
          <DrawerBody>
            <Text fontWeight="bold" mb={2}>Patients:</Text>
            <CommunityPatientsList communityId={community.id} />
            <Divider my={4} />
            <Text fontWeight="bold" mb={2}>Meeting Schedules:</Text>
            <MeetingScheduleTable communityId={community.id} />
          </DrawerBody>
        </DrawerContent>
      </Drawer>
    );
  };
  
  export default CommunityDetailsDrawer;
  