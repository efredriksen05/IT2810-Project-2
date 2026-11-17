import { useState } from "react";
import { useRenameGalleryMutation } from "./useRenameGalleryMutation";

// Manages gallery rename state and handles saving a new gallery title
export function useGalleryRename(
  galleryId: string,
  onSuccess: (title: string) => void,
) {
  const [isRenaming, setIsRenaming] = useState(false);
  const [titleInput, setTitleInput] = useState("");

  const {
    renameGallery,
    renaming,
    error: renameError,
  } = useRenameGalleryMutation();

  function handleStartRenaming(currentTitle: string) {
    setTitleInput(currentTitle);
    setIsRenaming(true);
  }

  function handleCancelRenaming() {
    setIsRenaming(false);
  }

  async function handleRename() {
    const updatedGallery = await renameGallery(galleryId, titleInput);

    if (!updatedGallery) return;

    setIsRenaming(false);
    setTitleInput(updatedGallery.title);
    onSuccess(updatedGallery.title);
  }

  return {
    isRenaming,
    setIsRenaming,
    titleInput,
    setTitleInput,
    renaming,
    renameError,
    handleStartRenaming,
    handleCancelRenaming,
    handleRename,
  };
}
