import { VStack, Heading, Button, Spacer } from "@chakra-ui/react";
import { logout } from "../../hooks/useAuth";

interface Community {
  id: number;
  name: string;
}

interface SidebarProps {
  communities: Community[];
}

const Sidebar = ({ communities }: SidebarProps) => (
  <VStack align="start" spacing={3}>
    <Heading size="md" mb={2}>My Communities</Heading>
    {communities.length === 0 ? (
      <Button variant="ghost" isDisabled>
        No communities joined
      </Button>
    ) : (
      communities.map((c) => (
        <Button
          key={c.id}
          variant="ghost"
          width="100%"
          justifyContent="flex-start"
        >
          {c.name}
        </Button>
      ))
    )}
    <Spacer />
    <Button
      colorScheme="red"
      variant="outline"
      width="100%"
      onClick={logout}
    >
      Logout
    </Button>
  </VStack>
);

export default Sidebar;
