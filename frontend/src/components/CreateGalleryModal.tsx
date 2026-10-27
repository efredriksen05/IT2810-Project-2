import { LucideX } from "lucide-react";
import { useState } from "react";

type CreateGalleryModalProps = {
  onClose: () => void;
};

export default function CreateGalleryModal({
  onClose,
}: CreateGalleryModalProps) {
  const [title, setTitle] = useState("");
  const isTitleValid = title.trim().length > 0;
  return (
    <div className="fixed inset-0 z-50 flex text-center items-center justify-center bg-black/50">
      <div className="relative w-3/4 h-3/4 rounded-2xl bg-white p-8 shadow-xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-6 right-6 cursor-pointer"
          aria-label="Close"
        >
          <LucideX size={28} />
        </button>

        <h2 className="text-3xl font-light">Create a new gallery</h2>
        <div className="illustration flex items-center justify-center mt-10">
          <div className="right h-40 w-40 bg-gray-300 border-2 border-white rounded-tl-lg rounded-bl-lg"></div>
          <div className="left">
            <div className="h-20 w-40 bg-gray-300 border-2 border-white rounded-tr-lg"></div>
            <div className="h-20 w-40 bg-gray-300 border-2 border-white rounded-br-lg"></div>
          </div>
        </div>
        <input
          id="gallery-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Enter gallery title"
          className="w-full rounded-lg border mt-10 border-gray-300 p-3 outline-none focus:border-blue-600"
        />
        <button
          type="button"
          disabled={!isTitleValid}
          className={`w-full rounded-full h-15 text-xl mt-10 transition-colors ${
            isTitleValid
              ? "bg-[#9FBFBC] text-white font-bold cursor-pointer hover:bg-[#657C7A]"
              : "bg-gray-300 text-gray-500 cursor-not-allowed"
          }`}
        >
          Create
        </button>
      </div>
    </div>
  );
}
