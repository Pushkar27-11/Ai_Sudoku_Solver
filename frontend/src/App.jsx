import { motion } from "framer-motion";
import { pageVariants } from "./animations/pageVariants";
import AppLayout from "./components/layout/AppLayout";
import Home from "./pages/Home";

export default function App() {
  return (
    <AppLayout>
      <motion.div
        className="flex flex-col gap-6"
        initial="initial"
        animate="animate"
        exit="exit"
        variants={pageVariants}
      >
        <Home />
      </motion.div>
    </AppLayout>
  );
}
