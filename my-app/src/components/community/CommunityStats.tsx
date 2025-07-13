import { Stat, StatLabel, StatNumber, StatHelpText, SimpleGrid } from "@chakra-ui/react";

const CommunityStats = () => {
  return (
    <SimpleGrid columns={[1, 3]} spacing={6} mb={6}>
      <Stat>
        <StatLabel>Community Rank</StatLabel>
        <StatNumber>#3</StatNumber>
        <StatHelpText>Across all mental health groups</StatHelpText>
      </Stat>
      <Stat>
        <StatLabel>Doctor Badge</StatLabel>
        <StatNumber>🏅 Gold Tier</StatNumber>
        <StatHelpText>Reputation & Trust</StatHelpText>
      </Stat>
      <Stat>
        <StatLabel>Active Members</StatLabel>
        <StatNumber>326</StatNumber>
        <StatHelpText>Last 7 days</StatHelpText>
      </Stat>
    </SimpleGrid>
  );
};

export default CommunityStats;
