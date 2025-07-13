import {
    Button,
    FormControl,
    FormLabel,
    Input,
    Stack,
  } from "@chakra-ui/react";
  import { useState } from "react";
  
  const LoginForm = () => {
    const [form, setForm] = useState({ email: "", password: "" });
  
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      setForm({ ...form, [e.target.name]: e.target.value });
    };
  
    const handleLogin = () => {
      // Replace with actual API call
      console.log("Logging in with", form);
    };
  
    return (
      <Stack spacing={4}>
        <FormControl id="email">
          <FormLabel>Email</FormLabel>
          <Input type="email" name="email" value={form.email} onChange={handleChange} />
        </FormControl>
  
        <FormControl id="password">
          <FormLabel>Password</FormLabel>
          <Input type="password" name="password" value={form.password} onChange={handleChange} />
        </FormControl>
  
        <Button colorScheme="teal" onClick={handleLogin}>Login</Button>
      </Stack>
    );
  };
  
  export default LoginForm;