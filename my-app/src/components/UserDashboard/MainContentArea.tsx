// MainContentArea.tsx
import { VStack } from "@chakra-ui/react";
import WelcomeHeader from "./WelcomeHeader";
import Appointments from "./Appointments";
import MyBlogSection from "./MyBlogSection";
import MeetingSchedule from "./MeetingSchedule";
import CommunityChats from "./CommunityChats";
import type { Appointment, BlogPost, Meeting } from "../../hooks/useUserDashboard";

interface MainContentAreaProps {
  appointments: Appointment[];
  blogs: BlogPost[];
  meetings: Meeting[];
  userName: string;
}

const MainContentArea = ({
  appointments,
  blogs,
  meetings,
  userName,
}: MainContentAreaProps) => (
  <VStack spacing={6} align="stretch">
    <WelcomeHeader name={userName} />
    <Appointments data={appointments} />
    <MyBlogSection posts={blogs} />
    <MeetingSchedule meetings={meetings} />
    <CommunityChats />
  </VStack>
);

export default MainContentArea;
