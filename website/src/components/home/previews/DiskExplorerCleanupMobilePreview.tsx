import TreemapMobilePreview from './TreemapMobilePreview'

const MARKED_PATHS = new Set([
  '/Users/demo/Downloads/InstallAssistant.pkg',
  '/Users/demo/Downloads/TV.Show.S01.1080p.WEB-DL',
  '/Users/demo/Downloads/ubuntu-24.04-desktop-amd64.iso',
])

export default function DiskExplorerCleanupMobilePreview() {
  return <TreemapMobilePreview markedForDeletion={MARKED_PATHS} />
}
