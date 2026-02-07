import { useLocalStorage } from "../hooks/useLocalStorage";
import React, { useState, useMemo } from "react";
import {
  Clock,
  Moon,
  Sun,
  Briefcase,
  Coffee,
  Zap,
  BarChart2,
  Trash2,
  Plus,
} from "lucide-react";

const TimeBlocker = () => {
  // Config: Day starts at 6:00 (06:00) and ends at 22:00 (10:00 PM) based on sleep cycle
  const START_HOUR = 6;
  const END_HOUR = 22;
  const TOTAL_SLOTS = (END_HOUR - START_HOUR) * 2; // 30 min slots
  const STORAGE_KEY = "day-planner-tasks";

  const { get, set: saveToStorage } = useLocalStorage();

  // Initial State: Load tasks from local storage if available
  const [tasks, setTasks] = useState(() => {
    const savedTasks = get(STORAGE_KEY);
    return savedTasks || [];
  });

  const [selectedSlot, setSelectedSlot] = useState(null);
  const [taskName, setTaskName] = useState("");
  const [category, setCategory] = useState("Deep Work");

  const categories = [
    { name: "Deep Work", color: "bg-blue-500", icon: Zap },
    { name: "Shallow Work", color: "bg-emerald-500", icon: Briefcase },
    { name: "Learning", color: "bg-purple-500", icon: Sun },
    { name: "Break/Life", color: "bg-amber-400", icon: Coffee },
  ];

  // Helper to format time
  const formatTime = (index) => {
    const totalMinutes = START_HOUR * 60 + index * 30;
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    const period = hours >= 12 ? "PM" : "AM";
    const displayHour = hours > 12 ? hours - 12 : hours;
    return `${displayHour}:${minutes === 0 ? "00" : minutes} ${period}`;
  };

  // Add or Update a Task
  const handleSaveTask = () => {
    if (selectedSlot === null || !taskName) return;

    const newTask = {
      id: Date.now(),
      slotIndex: selectedSlot,
      name: taskName,
      category: category,
      duration: 0.5, // Base unit
    };

    // Remove any existing task in this slot
    const cleanedTasks = tasks.filter((t) => t.slotIndex !== selectedSlot);

    // Sort tasks by slot index to keep order
    const updatedTasks = [...cleanedTasks, newTask].sort(
      (a, b) => a.slotIndex - b.slotIndex,
    );

    // Update State and Local Storage
    setTasks(updatedTasks);
    saveToStorage(STORAGE_KEY, updatedTasks);

    setSelectedSlot(null);
    setTaskName("");
  };

  const handleDelete = (slotIndex) => {
    const updatedTasks = tasks.filter((t) => t.slotIndex !== slotIndex);

    // Update State and Local Storage
    setTasks(updatedTasks);
    saveToStorage(STORAGE_KEY, updatedTasks);

    setSelectedSlot(null);
  };

  // Group continuous tasks for visualization
  const groupedTasks = useMemo(() => {
    const slots = Array(TOTAL_SLOTS).fill(null);
    tasks.forEach((t) => (slots[t.slotIndex] = t));

    const groups = [];
    let currentGroup = null;

    for (let i = 0; i < TOTAL_SLOTS; i++) {
      const task = slots[i];

      if (!task) {
        if (currentGroup) {
          groups.push(currentGroup);
          currentGroup = null;
        }
        // Push empty slot
        groups.push({ type: "empty", startIndex: i, count: 1 });
        continue;
      }

      if (currentGroup) {
        // Check if same task name and category to combine
        if (
          task.name === currentGroup.name &&
          task.category === currentGroup.category
        ) {
          currentGroup.count += 1;
          currentGroup.endIndex = i;
        } else {
          groups.push(currentGroup);
          currentGroup = {
            ...task,
            type: "task",
            startIndex: i,
            endIndex: i,
            count: 1,
          };
        }
      } else {
        currentGroup = {
          ...task,
          type: "task",
          startIndex: i,
          endIndex: i,
          count: 1,
        };
      }
    }
    if (currentGroup) groups.push(currentGroup);

    return groups;
  }, [tasks, TOTAL_SLOTS]);

  // Analytics
  const analytics = useMemo(() => {
    const stats = {};
    categories.forEach((c) => (stats[c.name] = 0));
    tasks.forEach((t) => {
      if (stats[t.category] !== undefined) {
        stats[t.category] += 0.5;
      }
    });
    return stats;
  }, [tasks, categories]);

  return (
    <div className="flex flex-col md:flex-row h-screen bg-gray-50 font-sans text-gray-800">
      {/* Sidebar / Analytics */}
      <div className="w-full md:w-80 bg-white border-r border-gray-200 p-6 flex flex-col">
        <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
          <Clock className="w-6 h-6 text-blue-600" />
          Day Planner
        </h2>

        <div className="mb-8">
          <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">
            Focus Distribution
          </h3>
          <div className="space-y-4">
            {categories.map((cat) => (
              <div key={cat.name}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="flex items-center gap-2">
                    <cat.icon className="w-4 h-4" />
                    {cat.name}
                  </span>
                  <span className="font-bold">{analytics[cat.name]} hrs</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full ${cat.color}`}
                    style={{
                      width: `${Math.min((analytics[cat.name] / 12) * 100, 100)}%`,
                    }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-auto p-4 bg-indigo-50 rounded-xl border border-indigo-100">
          <h4 className="font-semibold text-indigo-900 mb-2">Sleep Cycle</h4>
          <p className="text-sm text-indigo-700 flex items-center gap-2">
            <Moon className="w-4 h-4" /> 10:00 PM - 06:00 AM
          </p>
          <p className="text-xs text-indigo-500 mt-1">
            Restricted from planning to ensure recovery.
          </p>
        </div>
      </div>

      {/* Main Timeline */}
      <div className="flex-1 overflow-y-auto p-4 md:p-8">
        <div className="max-w-2xl mx-auto">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-bold text-gray-700">
              Today's Timeline
            </h3>
            <span className="text-sm text-gray-400">06:00 AM - 10:00 PM</span>
          </div>

          <div className="space-y-1 relative">
            {/* Render Timeline Groups */}
            {groupedTasks.map((group, idx) => {
              if (group.type === "empty") {
                // Render individual empty slots for interactivity
                return Array.from({ length: group.count }).map((_, subIdx) => {
                  const actualIndex = group.startIndex + subIdx;
                  const isSelected = selectedSlot === actualIndex;
                  return (
                    <div
                      key={`empty-${actualIndex}`}
                      onClick={() => setSelectedSlot(actualIndex)}
                      className={`flex items-center h-12 border-l-2 pl-4 transition-all cursor-pointer group
                          ${isSelected ? "border-blue-500 bg-blue-50" : "border-gray-200 hover:border-gray-300 hover:bg-gray-50"}
                        `}
                    >
                      <div className="w-20 text-xs text-gray-400 font-mono">
                        {formatTime(actualIndex)}
                      </div>

                      {isSelected ? (
                        <div className="flex-1 flex items-center gap-2 animate-in fade-in slide-in-from-left-2 duration-200">
                          <input
                            autoFocus
                            type="text"
                            placeholder="Task name..."
                            className="flex-1 p-1 px-2 border border-gray-300 rounded text-sm focus:outline-none focus:border-blue-500"
                            value={taskName}
                            onChange={(e) => setTaskName(e.target.value)}
                            onKeyDown={(e) =>
                              e.key === "Enter" && handleSaveTask()
                            }
                          />
                          <select
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                            className="text-xs p-1 border border-gray-300 rounded"
                          >
                            {categories.map((c) => (
                              <option key={c.name} value={c.name}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                          <button
                            onClick={handleSaveTask}
                            className="p-1 bg-blue-500 text-white rounded hover:bg-blue-600"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="text-gray-300 text-sm group-hover:text-gray-400 italic">
                          + Add task
                        </div>
                      )}
                    </div>
                  );
                });
              } else {
                // Render Combined Task Block
                const catInfo = categories.find(
                  (c) => c.name === group.category,
                );
                // Calculate height based on slots.
                const height = group.count * 3; // roughly 3rem per slot

                return (
                  <div
                    key={`group-${group.startIndex}`}
                    className="flex relative group"
                  >
                    {/* Time Label (Start - End) */}
                    <div className="w-20 pt-2 text-xs text-gray-500 font-mono font-bold">
                      {formatTime(group.startIndex)}
                    </div>

                    {/* The Combined Card */}
                    <div
                      className={`flex-1 rounded-lg border shadow-sm p-3 mb-1 ml-4 ${catInfo?.color || "bg-gray-200"} bg-opacity-10 border-opacity-20 hover:shadow-md transition-all`}
                      style={{
                        minHeight: `${group.count * 3}rem`,
                        borderColor: "currentColor",
                      }}
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-bold text-gray-800">
                            {group.name}
                          </h4>
                          <span
                            className={`text-xs px-2 py-0.5 rounded-full text-white ${catInfo?.color} inline-block mt-1`}
                          >
                            {group.category}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="block text-xs font-bold text-gray-500">
                            {group.count * 0.5} hr
                            {group.count * 0.5 > 0.5 ? "s" : ""}
                          </span>
                          <span className="text-[10px] text-gray-400">
                            Until {formatTime(group.endIndex + 1)}
                          </span>
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          // Naive delete: remove all slots in this group
                          for (
                            let i = group.startIndex;
                            i <= group.endIndex;
                            i++
                          )
                            handleDelete(i);
                        }}
                        className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 p-1 bg-white text-red-500 rounded shadow-sm hover:bg-red-50"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              }
            })}
          </div>

          <div className="mt-8 text-center text-xs text-gray-400">
            End of day (10:00 PM) • Sleep Cycle Begins
          </div>
        </div>
      </div>
    </div>
  );
};

export default TimeBlocker;
