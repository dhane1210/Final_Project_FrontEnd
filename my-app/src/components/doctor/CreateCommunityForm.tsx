import {
  Box,
  Button,
  FormControl,
  FormLabel,
  Input,
  useToast,
} from "@chakra-ui/react";
import { useState } from "react";
import axios from "axios";
import { getToken } from "../../hooks/useAuth";

const CreateCommunityForm = ({ onCreated }: { onCreated: () => void }) => {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [topicTag, setTopicTag] = useState("");
  const toast = useToast();

  const handleCreate = async () => {
    try {
      const token = getToken();

      await axios.post(
        "http://localhost:8080/api/communities",
        {
          name,
          description,
          topicTag,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      toast({
        title: "Community created.",
        status: "success",
        duration: 3000,
        isClosable: true,
      });

      setName("");
      setDescription("");
      setTopicTag("");
      onCreated();
    } catch (err: any) {
      toast({
        title: "Failed to create community.",
        description: err.response?.data?.message || "Try again later",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    }
  };

  return (
    <Box mt={4}>
      <FormControl mb={2}>
        <FormLabel>Community Name</FormLabel>
        <Input value={name} onChange={(e) => setName(e.target.value)} />
      </FormControl>
      <FormControl mb={2}>
        <FormLabel>Description</FormLabel>
        <Input value={description} onChange={(e) => setDescription(e.target.value)} />
      </FormControl>
      <FormControl mb={2}>
        <FormLabel>Topic Tag</FormLabel>
        <Input value={topicTag} onChange={(e) => setTopicTag(e.target.value)} />
      </FormControl>
      <Button mt={2} colorScheme="teal" onClick={handleCreate}>
        Create Community
      </Button>
    </Box>
  );
};

export default CreateCommunityForm;
