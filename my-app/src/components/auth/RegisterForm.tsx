import {
    Button,
    FormControl,
    FormLabel,
    Input,
    Stack,
  } from "@chakra-ui/react";
  import { useState } from "react";
  
  const RegisterForm = () => {
    const [form, setForm] = useState({
      username: "",
      email: "",
      password: ""
    });
  
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      setForm({ ...form, [e.target.name]: e.target.value });
    };
  
    const handleRegister = () => {
      // Replace with actual API call
      console.log("Registering user", form);
    };
  
    return (
      <Stack spacing={4}>
        <FormControl id="username">
          <FormLabel>Username</FormLabel>
          <Input name="username" value={form.username} onChange={handleChange} />
        </FormControl>
  
        <FormControl id="email">
          <FormLabel>Email</FormLabel>
          <Input type="email" name="email" value={form.email} onChange={handleChange} />
        </FormControl>
  
        <FormControl id="password">
          <FormLabel>Password</FormLabel>
          <Input type="password" name="password" value={form.password} onChange={handleChange} />
        </FormControl>
  
        <Button colorScheme="teal" onClick={handleRegister}>Register</Button>
      </Stack>
    );
  };
  
  export default RegisterForm;