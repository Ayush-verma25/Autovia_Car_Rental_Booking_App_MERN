import React from "react";
import { useAppContext } from "../context/AppContext";
import toast from "react-hot-toast";

const Login = () => {
  const { setShowLogin, axios, setToken, navigate } = useAppContext();

  const dialogRef = React.useRef(null);
  const id = React.useId();
  const [state, setState] = React.useState("login");
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  React.useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog.open) dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  const closeDialog = () => {
    if (dialogRef.current?.open) dialogRef.current.close();
    setShowLogin(false);
  };

  const onSubmitHandler = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    try {
      const { data } = await axios.post(`/api/user/${state}`, {
        name,
        email: email.trim(),
        password,
      });

      if (data.success) {
        setToken(data.token);
        localStorage.setItem("token", data.token);
        axios.defaults.headers.common["Authorization"] = data.token;
        setShowLogin(false);
        navigate("/");
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={`${id}-title`}
      onCancel={(event) => {
        event.preventDefault();
        closeDialog();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) closeDialog();
      }}
      className="m-auto w-80 max-w-[calc(100%-2rem)] rounded-lg bg-white sm:w-88 text-sm text-gray-600 backdrop:bg-black/50"
    >
      <form
        onSubmit={onSubmitHandler}
        className="flex flex-col gap-4 m-auto items-start p-8 py-12 w-full text-gray-500 rounded-lg shadow-xl border border-gray-200 bg-white"
      >
        <button
          type="button"
          className="self-end text-primary cursor-pointer"
          onClick={closeDialog}
        >
          Close
        </button>
        <h2 id={`${id}-title`} className="text-2xl font-medium m-auto">
          <span className="text-primary">User</span>{" "}
          {state === "login" ? "Login" : "Sign Up"}
        </h2>
        {state === "register" && (
          <div className="w-full">
            <label htmlFor={`${id}-name`}>Name</label>
            <input
              id={`${id}-name`}
              onChange={(e) => setName(e.target.value)}
              value={name}
              placeholder="type here"
              className="border border-gray-200 rounded w-full p-2 mt-1 outline-primary"
              type="text"
              required
            />
          </div>
        )}
        <div className="w-full ">
          <label htmlFor={`${id}-email`}>Email</label>
          <input
            id={`${id}-email`}
            onChange={(e) => setEmail(e.target.value)}
            value={email}
            placeholder="type here"
            className="border border-gray-200 rounded w-full p-2 mt-1 outline-primary"
            type="email"
            required
          />
        </div>
        <div className="w-full ">
          <label htmlFor={`${id}-password`}>Password</label>
          <input
            id={`${id}-password`}
            onChange={(e) => setPassword(e.target.value)}
            value={password}
            placeholder="type here"
            className="border border-gray-200 rounded w-full p-2 mt-1 outline-primary"
            type="password"
            minLength={state === "register" ? 8 : undefined}
            required
          />
        </div>
        {state === "register" ? (
          <p>
            Already have account?{" "}
            <button
              type="button"
              onClick={() => setState("login")}
              className="text-primary cursor-pointer"
            >
              Log in
            </button>
          </p>
        ) : (
          <p>
            Create an account?{" "}
            <button
              type="button"
              onClick={() => setState("register")}
              className="text-primary cursor-pointer"
            >
              Sign up
            </button>
          </p>
        )}
        <button
          type="submit"
          disabled={isSubmitting}
          className="bg-primary text-white w-full py-2 rounded-md disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting
            ? "Please wait..."
            : state === "register"
              ? "Create Account"
              : "Login"}
        </button>
      </form>
    </dialog>
  );
};

export default Login;
